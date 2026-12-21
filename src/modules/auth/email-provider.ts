const providers = new Set([
  'gmail.com','googlemail.com','yahoo.com','yahoo.co.uk','yahoo.ca','yahoo.in','ymail.com',
  'zoho.com','zohomail.com','outlook.com','hotmail.com','hotmail.co.uk','live.com','live.co.uk',
  'icloud.com','me.com','mac.com','proton.me','protonmail.com','pm.me','aol.com','gmx.com',
  'gmx.net','mail.com','yandex.com','yandex.ru','fastmail.com'
]);

export function isSupportedEmailProvider(email:string){
  const domain=email.trim().toLowerCase().split('@').at(-1) || '';
  return providers.has(domain);
}
