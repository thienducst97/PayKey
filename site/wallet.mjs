import { prepareJoyID, connectJoyID, getBalance } from './testnet.mjs';

const byId = id => document.getElementById(id);
const menu = byId('joy-wallet');
const label = byId('joy-label');
const status = byId('joy-status');
const connect = byId('joy-connect');
const refresh = byId('joy-refresh');
const balance = byId('joy-balance');
let address = '';
let session = 0;

async function readCapacity() {
 const current = session;
 refresh.disabled = true;
 balance.textContent = 'Reading live-cell capacity…';
 try {
  const result = await getBalance(address);
  if (current === session) balance.textContent = result.balance + ' CKB live-cell capacity · Block ' + result.block;
 } catch (error) {
  if (current === session) balance.textContent = error.message;
 } finally {
  if (current === session) refresh.disabled = false;
 }
}

let sdkReady = false;
async function loadWallet() {
 if (sdkReady || !menu.open) return;
 status.textContent = 'Loading JoyID…';
 try {
  await prepareJoyID();
  sdkReady = true;
  connect.disabled = false;
  status.textContent = 'Approve the connection in JoyID.';
 } catch (error) {
  status.textContent = 'JoyID unavailable. Reopen this menu to retry.';
 }
}
menu.addEventListener('toggle', loadWallet);
connect.onclick = async () => {
 connect.disabled = true;
 status.textContent = 'Waiting for JoyID approval…';
 try {
  address = await connectJoyID();
  session++;
  label.textContent = address.slice(0, 8) + '…' + address.slice(-5);
  byId('joy-address').textContent = address;
  byId('joy-explorer').href = 'https://testnet.explorer.nervos.org/address/' + encodeURIComponent(address);
  byId('joy-account').hidden = false;
  connect.hidden = true;
  status.textContent = 'Wallet connected';
  await readCapacity();
 } catch (error) {
  status.textContent = 'Connection failed: ' + error.message;
 } finally {
  connect.disabled = false;
 }
};
refresh.onclick = readCapacity;
byId('joy-copy').onclick = async () => {
 try {
  await navigator.clipboard.writeText(address);
  if (address) status.textContent = 'Address copied';
 } catch {
  if (address) status.textContent = 'Select and copy the address shown below.';
 }
};
byId('joy-disconnect').onclick = () => {
 session++;
 address = '';
 byId('joy-address').textContent = '';
 byId('joy-explorer').removeAttribute('href');
 byId('joy-account').hidden = true;
 connect.hidden = false;
 label.textContent = 'Connect JoyID';
 status.textContent = 'Disconnected from PayKey';
 connect.focus();
};
document.addEventListener('click', event => {
 if (menu.open && !menu.contains(event.target)) menu.open = false;
});
menu.addEventListener('keydown', event => {
 if (event.key === 'Escape') {
  menu.open = false;
  label.focus();
 }
});

