create table if not exists invoice (
  invoice_id int auto_increment not null,
  reference varchar(256) unique not null, 
  publish_date datetime,
  total_no_vat decimal(10,2) not null default 0.00, 
  total_vat decimal(10,2) not null default 0.00, 
  total_with_vat decimal(10,2) not null default 0.00,  
  primary key(invoice_id)
);

create table if not exists invoice_article (
  article_id int auto_increment not null,
  invoice_id int not null,
  name varchar(256) unique not null, 
  quantity decimal(10,2) not null default 1, 
  unit_price decimal(10,2) not null default 0.00, 
  vat_rate decimal(5,2) not null default 0.00,
  total_no_vat decimal(10,2) as (quantity * unit_price) stored,
  total_vat decimal(10,2) as (total_no_vat * vat_rate) stored,
  total_with_vat decimal(10,2) as (total_no_vat + total_vat) stored,  
  primary key(article_id),
  foreign key (invoice_id) references invoice(invoice_id) on delete cascade
);

