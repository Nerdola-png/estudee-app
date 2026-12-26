-- Fotos de celular passam fácil de 2 MB: o limite do bucket de fotos de perfil sobe para 5 MB.
update storage.buckets set file_size_limit = 5242880 where id = 'avatars';
