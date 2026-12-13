import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'

test('Migration and role boundaries with simulated Supabase identities', async t => {
 const db=new PGlite()
 t.after(()=>db.close())
 const exec=sql=>db.exec(sql)
 const count=async table=>(await db.query('select count(*)::int as n from public.'+table)).rows[0].n
 const id=i=>"'00000000-0000-4000-8000-00000000000"+i+"'"
 const [a,b,c,d,e]=[1,2,3,4,5].map(id)
 await exec(`create role anon; create role authenticated; create role service_role bypassrls;
 create schema auth; grant usage on schema auth to authenticated;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select current_setting('request.sub',true)::uuid$$;
 insert into auth.users values (${a}),(${b});`)
 await exec(readFileSync('supabase/migrations/20261213000100_core.sql','utf8'))
 await exec('create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[])')
 await exec(readFileSync('supabase/migrations/20261213000200_storage.sql','utf8'))
 await exec(readFileSync('docs/verify.sql','utf8'))
 await exec(readFileSync('supabase/migrations/20261213000300_lost_found.sql','utf8'))
 await exec(readFileSync('supabase/migrations/20261213000400_boarding_jobs.sql','utf8'))
 await exec(readFileSync('supabase/migrations/20261213000500_moderation.sql','utf8'))
 await exec(`insert into institutions values (${c},'Test institution','state');
 insert into campuses values (${d},${c},'Test branch',7,80);
 set role anon;`)
 assert.equal(await count('campuses'),1)
 const denied=(sql,code='42501')=>assert.rejects(exec(sql),{code})
 await denied('select * from profiles')
 await denied('select * from listings')
 await denied('select * from reports')
 await denied("select review_listing(gen_random_uuid(),'published','Invalid anonymous action')")
 await exec(`reset role; set role authenticated; set request.sub=${a}`)
 const profile=(user,role)=>`insert into profiles(id,display_name,role,campus_id) values (${user},'Test','${role}',${d})`
 await denied(profile(a,'admin'))
 await denied(profile(b,'student'))
 await exec(profile(a,'student'))
 await denied("update profiles set role='admin'")
 await denied("update profiles set verification='email'")
 const submit=(owner, date='current_date')=>`insert into listings(owner_id,campus_id,kind,title,description,category,location,item_date)
 values (${owner},${d},'found','Keys','Found keys','Personal','Library',${date}) returning id`
 await denied(submit(b))
 await denied(submit(a,'current_date + 1'))
 const post=(await db.query(submit(a))).rows[0].id
 await exec(`set request.sub=${b}`)
 assert.equal((await db.query('select resolve_lost_found($1) as ok',[post])).rows[0].ok,false)
 await exec(`set request.sub=${a}`)
 assert.equal((await db.query('select resolve_lost_found($1) as ok',[post])).rows[0].ok,true)
 await exec(`reset role; delete from listings where id='${post}'; set role authenticated;`)
 await exec(`reset role; ${profile(b,'employer')};
 insert into listings(id,owner_id,campus_id,kind,title,description,category,location,item_date)
 values (${e},${b},${d},'lost','Test','Testing','Test','Test',current_date);
 insert into listing_contacts values (${e},'private');
 set role authenticated;`)
 assert.equal(await count('profiles'),1)
 assert.equal(await count('listings'),0)
 assert.equal(await count('listing_contacts'),0)
 const bookmark=`insert into saved_posts(user_id,listing_id) values (${a},${e})`
 await denied(bookmark)
 await exec(`reset role; update listings set status='published'; set role authenticated;`)
 assert.equal(await count('listings'),1)
 await exec(`reset role; update profiles set suspended=true where id=${b}; set role authenticated;`)
 assert.equal(await count('listings'),0)
 await exec(`reset role; update profiles set suspended=false where id=${b}; set role authenticated;`)
 await exec(bookmark)
 await denied(bookmark,'23505')
 await denied(`insert into saved_posts(user_id,listing_id) values (${b},${e})`)
 await denied(`update listings set status='removed' where id=${e}`)
 assert.equal(await count('listing_contacts'),0)
 await exec(`insert into reports(reporter_id,listing_id,reason) values (${a},${e},'Suspicious');
 set request.sub=${b};`)
 assert.equal(await count('saved_posts'),0)
 assert.equal(await count('reports'),0)
 assert.equal((await db.query(`delete from saved_posts where user_id=${a} returning listing_id`)).rows.length,0)
 await denied(`insert into reports(reporter_id,listing_id,reason) values (${b},${e},'Self report')`)
 await denied(`insert into reports(reporter_id,listing_id,reason) values (${a},${e},'Spoofed report')`)
 await exec(`reset role; update profiles set suspended=true where id=${a}; set request.sub=${a}; set role authenticated;`)
 assert.equal(await count('listings'),0)
 const job = (owner) => `insert into listings(owner_id,campus_id,kind,title,description,category,location,salary,working_hours,work_mode,expires_at)
 values (${owner},${d},'job','Tutor','Part time tutoring','Teaching','Campus','LKR 1000','Two hours','onsite',now()+interval '7 days')`
 const boarding = (owner) => `insert into listings(owner_id,campus_id,kind,title,description,category,location,monthly_rent,deposit,available,latitude,longitude)
 values (${owner},${d},'boarding','Room','Room near campus','Room','Campus',10000,5000,true,7,80)`
 await denied(job(a))
 await exec(`set request.sub=${b}`)
 await exec(job(b))
 await denied(boarding(b))
 await exec(`reset role; update profiles set role='boarding_owner',suspended=false where id=${a};
 set request.sub=${a}; set role authenticated;`)
 await exec(boarding(a))
 await denied(job(a))
 assert.equal((await db.query("select count(*)::int as n from listings where status='pending'")).rows[0].n,1)
 const pendingId = (await db.query("select id from listings where status='pending'")).rows[0].id
 const review = (status) => db.query('select review_listing($1,$2,$3) as ok',[pendingId,status,'Review test reason'])
 await assert.rejects(review('published'),{code:'42501'})
 await denied("select review_report(gen_random_uuid(),'dismissed','Unauthorized decision')")
 await exec(`reset role; update profiles set role='admin' where id=${a}; set role authenticated;`)
 assert.equal((await review('removed')).rows[0].ok,false)
 assert.equal((await review('published')).rows[0].ok,true)
 assert.equal((await review('published')).rows[0].ok,false)
 assert.equal((await review('removed')).rows[0].ok,true)
 const reportId = (await db.query('select id from reports')).rows[0].id
 const report = () => db.query("select review_report($1,'actioned','Report reviewed') as ok",[reportId])
 assert.equal((await report()).rows[0].ok,true)
 assert.equal((await report()).rows[0].ok,false)
 assert.equal(await count('moderation_log'),3)
 await exec(`reset role; update profiles set suspended=true where id=${a}; set role authenticated;`)
 await assert.rejects(review('published'),{code:'42501'})

 await exec(`reset role;
 create table storage.objects(bucket_id text not null,name text not null,primary key(bucket_id,name));
 alter table storage.objects enable row level security;
 grant usage on schema storage to authenticated;
 grant select,insert on storage.objects to authenticated;`)
 await exec(readFileSync('supabase/migrations/20261213000600_community_sections.sql','utf8'))
 const [otherInstitution,otherCampus,sisterCampus] = [6,7,8].map(id)
 await exec(`insert into institutions values (${otherInstitution},'Other institution','state');
 insert into campuses values (${otherCampus},${otherInstitution},'Other campus',8,81),
 (${sisterCampus},${c},'Sister campus',7,80);
 update profiles set role='student',suspended=false where id=${a};
 update profiles set role='student',campus_id=${otherCampus} where id=${b};
 set request.sub=${a}; set role authenticated;`)
 await denied(job(a))
 const limited=(await db.query(`insert into listings(owner_id,campus_id,kind,title,description,category,location,item_date,audience)
 values (${a},${d},'lost','Umbrella','Black umbrella','Personal','Library',current_date,'institution') returning id`)).rows[0].id
 const picture=limited+'/1.webp'
 await exec(`insert into listing_images values ('${limited}',1,'${picture}');
 insert into storage.objects values ('listing-images','${picture}');`)
 await denied(`insert into storage.objects values ('listing-images','${limited}/2.webp')`)
 await exec(`reset role; update listings set status='published' where id='${limited}';
 set request.sub=${b}; set role authenticated;`)
 const scoped=(table,column,value)=>db.query(`select * from ${table} where ${column}=$1`,[value])
 assert.equal((await scoped('listings','id',limited)).rows.length,0)
 assert.equal((await scoped('storage.objects','name',picture)).rows.length,0)
 await denied(`insert into listing_images values ('${limited}',2,'${limited}/2.webp')`)
 await exec(`reset role; update profiles set campus_id=${sisterCampus} where id=${b}; set role authenticated;`)
 assert.equal((await scoped('listings','id',limited)).rows.length,1)
 assert.equal((await scoped('storage.objects','name',picture)).rows.length,1)
 await exec(`set request.sub=${a}`)
 const event=(await db.query(`insert into listings(owner_id,campus_id,kind,title,description,category,location,audience,event_date,venue,price_lkr)
 values (${a},${d},'event','Open day','Campus open day','Talk','Town','campus',current_date+1,'Main hall',0) returning id`)).rows[0].id
 await exec(`reset role; update listings set status='published' where id='${event}';
 set request.sub=${b}; set role authenticated;`)
 assert.equal((await scoped('listings','id',event)).rows.length,0)
 await exec(`set request.sub=${a}`)
 const room=(await db.query(`insert into listings(owner_id,campus_id,kind,title,description,category,location,monthly_rent,deposit,available,latitude,longitude,capacity,takes_key_money,contact_phone)
 values (${a},${d},'boarding','Room','Room near campus','Room','Town',10000,0,true,7,80,2,false,'0712345678') returning id`)).rows[0].id
 await exec(`reset role; update listings set status='published' where id='${room}';
 set request.sub=${b}; set role authenticated;`)
 assert.equal((await db.query("update listings set title='Other author edit' where id=$1 returning id",[room])).rows.length,0)
 await exec(`set request.sub=${a}`)
 assert.equal((await db.query("update listings set monthly_rent=12000 where id=$1 returning status",[room])).rows[0].status,'pending')
 await denied(`insert into listings(owner_id,campus_id,kind,title,description,category,location,price_lkr)
 values (${a},${d},'food','Shop','Food nearby','Rice','Town',250)`)
 await exec(`insert into listings(owner_id,campus_id,kind,title,description,category,location,price_lkr,open_hours)
 values (${a},${d},'supplies','Bookshop','Stationery near campus','Books','Town',250,'8 am to 6 pm')`)
 await exec(`reset role; update profiles set role='shop_owner' where id=${b}; set request.sub=${b}; set role authenticated;`)
 await denied(job(b))
 await exec(`insert into listings(owner_id,campus_id,kind,title,description,category,location,price_lkr,open_hours)
 values (${b},${d},'food','Lunch shop','Rice and curry','Rice','Town',250,'8 am to 6 pm')`)

 await exec(`set request.sub=${a}`)
 await exec(`insert into listings(owner_id,campus_id,kind,title,description,category,location,salary,working_hours,work_mode,expires_at,contact_phone,capacity)
 values (${a},${d},'job','Tutor','Evening tuition','Tutoring','Town','LKR 1500','Two hours','onsite',now()+interval '7 days','0771234567',2)`)

 await exec('reset role')
 await exec(readFileSync('supabase/migrations/20261213000700_publish_listings.sql','utf8'))
 await exec(`set role authenticated; set request.sub=${a}`)
 assert.equal((await scoped('listings','id',room)).rows[0].status,'pending')
 const liveRoom=(await db.query(`insert into listings(owner_id,campus_id,kind,title,description,category,location,monthly_rent,deposit,available,latitude,longitude,capacity,takes_key_money,contact_phone)
 values (${a},${d},'boarding','Live room','Room near campus','Room','Town',10000,0,true,7,80,2,false,'0712345678') returning id,status`)).rows[0]
 assert.equal(liveRoom.status,'published')
 const livePhoto=liveRoom.id+'/1.webp'
 await exec(`insert into listing_images values ('${liveRoom.id}',1,'${livePhoto}');
 insert into storage.objects values ('listing-images','${livePhoto}');`)
 assert.equal((await db.query("update listings set monthly_rent=13000 where id=$1 returning status",[liveRoom.id])).rows[0].status,'published')
 await exec(`set request.sub=${b}`)
 assert.equal((await scoped('listings','id',liveRoom.id)).rows.length,1)
 assert.equal((await scoped('storage.objects','name',livePhoto)).rows.length,1)
 await denied(`insert into listing_images values ('${liveRoom.id}',2,'${liveRoom.id}/2.webp')`)
 await exec(`reset role; update profiles set role='admin' where id=${b}; set role authenticated;`)
 assert.equal((await db.query("select review_listing($1,'removed','Test removal') as ok",[liveRoom.id])).rows[0].ok,true)
 await exec(`set request.sub=${a}`)
 assert.equal((await db.query("update listings set monthly_rent=14000 where id=$1 returning status",[liveRoom.id])).rows.length,0)
 assert.equal((await scoped('listings','id',liveRoom.id)).rows[0].status,'removed')

})
