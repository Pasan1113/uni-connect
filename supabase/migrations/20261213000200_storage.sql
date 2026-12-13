-- No client object policies until validated uploads and signed downloads are implemented.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('listing-images','listing-images',false,5242880,array['image/jpeg','image/png','image/webp']),
('student-evidence','student-evidence',false,5242880,array['image/jpeg','image/png']);
