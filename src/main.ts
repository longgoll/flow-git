import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';

window.addEventListener('error', (e) => {
  console.error('Global Window Error:', e.error || e.message);
});

window.addEventListener('unhandledrejection', (e) => {
  // Ignore benign cancellation rejection emitted by Monaco DiffEditor when unmounted mid-diff
  if (e.reason instanceof Error && e.reason.message === 'no diff result available') {
    e.preventDefault();
    return;
  }
  console.error('Unhandled Promise Rejection:', e.reason);
});

const target = document.getElementById('app');
if (!target) {
  throw new Error('Target element #app not found in document');
}

const app = mount(App, { target });

export default app;
