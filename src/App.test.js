import { render, screen } from '@testing-library/react';
import App from './App';

test('renders main heading', () => {
  render(<App />);
  const heading = screen.getByText(/fetching, promises, async\/await/i);
  expect(heading).toBeInTheDocument();
});
