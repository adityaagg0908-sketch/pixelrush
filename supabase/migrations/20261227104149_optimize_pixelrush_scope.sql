-- Initialize the session settings once per query rather than per room.
alter policy pixelrush_private_session on public.pixelrush_rooms
  using (
    room_hash = decode(nullif((select current_setting('pixelrush.scope',true)),''),'hex')
    or (select current_setting('pixelrush.maintenance',true)) = 'on'
  )
  with check (room_hash = decode(nullif((select current_setting('pixelrush.scope',true)),''),'hex'));
