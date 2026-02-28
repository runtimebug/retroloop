import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '../button';

describe('Button', () => {
	it('renders with children text', () => {
		render(<Button>Click me</Button>);
		expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument();
	});

	it('calls onClick handler when clicked', async () => {
		const handleClick = jest.fn();
		const user = userEvent.setup();

		render(<Button onClick={handleClick}>Click me</Button>);

		await user.click(screen.getByRole('button'));
		expect(handleClick).toHaveBeenCalledTimes(1);
	});

	it('does not call onClick when disabled', async () => {
		const handleClick = jest.fn();
		const user = userEvent.setup();

		render(
			<Button onClick={handleClick} disabled>
				Click me
			</Button>,
		);

		await user.click(screen.getByRole('button'));
		expect(handleClick).not.toHaveBeenCalled();
	});

	it('does not call onClick when loading', async () => {
		const handleClick = jest.fn();
		const user = userEvent.setup();

		render(
			<Button onClick={handleClick} loading>
				Click me
			</Button>,
		);

		await user.click(screen.getByRole('button'));
		expect(handleClick).not.toHaveBeenCalled();
	});

	it('shows loading spinner when loading prop is true', () => {
		render(<Button loading>Click me</Button>);
		const button = screen.getByRole('button');
		expect(button).toHaveAttribute('aria-busy', 'true');
		// Check for spinner SVG
		expect(button.querySelector('svg.animate-spin')).toBeInTheDocument();
	});

	it('applies primary variant styles by default', () => {
		render(<Button>Click me</Button>);
		const button = screen.getByRole('button');
		expect(button).toHaveClass('bg-[var(--color-primary)]');
	});

	it('applies secondary variant styles', () => {
		render(<Button variant="secondary">Click me</Button>);
		const button = screen.getByRole('button');
		expect(button).toHaveClass('bg-[var(--color-surface)]');
	});

	it('applies ghost variant styles', () => {
		render(<Button variant="ghost">Click me</Button>);
		const button = screen.getByRole('button');
		expect(button).toHaveClass('bg-transparent');
	});

	it('applies danger variant styles', () => {
		render(<Button variant="danger">Click me</Button>);
		const button = screen.getByRole('button');
		expect(button).toHaveClass('bg-[var(--color-danger)]');
	});

	it('applies small size styles', () => {
		render(<Button size="sm">Click me</Button>);
		const button = screen.getByRole('button');
		expect(button).toHaveClass('px-3', 'py-1.5', 'text-sm', 'h-9');
	});

	it('applies medium size styles by default', () => {
		render(<Button>Click me</Button>);
		const button = screen.getByRole('button');
		expect(button).toHaveClass('px-4', 'py-2', 'text-sm', 'h-10');
	});

	it('applies large size styles', () => {
		render(<Button size="lg">Click me</Button>);
		const button = screen.getByRole('button');
		expect(button).toHaveClass('px-6', 'py-3', 'text-base', 'h-12');
	});

	it('applies fullWidth class when fullWidth prop is true', () => {
		render(<Button fullWidth>Click me</Button>);
		const button = screen.getByRole('button');
		expect(button).toHaveClass('w-full');
	});

	it('renders left icon when provided', () => {
		const LeftIcon = () => <span data-testid="left-icon">←</span>;
		render(<Button leftIcon={<LeftIcon />}>Click me</Button>);
		expect(screen.getByTestId('left-icon')).toBeInTheDocument();
	});

	it('renders right icon when provided', () => {
		const RightIcon = () => <span data-testid="right-icon">→</span>;
		render(<Button rightIcon={<RightIcon />}>Click me</Button>);
		expect(screen.getByTestId('right-icon')).toBeInTheDocument();
	});

	it('hides icons when loading', () => {
		const LeftIcon = () => <span data-testid="left-icon">←</span>;
		const RightIcon = () => <span data-testid="right-icon">→</span>;
		render(
			<Button leftIcon={<LeftIcon />} rightIcon={<RightIcon />} loading>
				Click me
			</Button>,
		);
		expect(screen.queryByTestId('left-icon')).not.toBeInTheDocument();
		expect(screen.queryByTestId('right-icon')).not.toBeInTheDocument();
	});

	it('sets button type attribute', () => {
		render(<Button type="submit">Submit</Button>);
		expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
	});

	it('defaults to button type', () => {
		render(<Button>Click me</Button>);
		expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
	});

	it('applies custom className', () => {
		render(<Button className="custom-class">Click me</Button>);
		expect(screen.getByRole('button')).toHaveClass('custom-class');
	});

	it('sets aria-label when provided', () => {
		render(<Button ariaLabel="Custom label">Click me</Button>);
		expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Custom label');
	});

	it('sets aria-disabled when disabled', () => {
		render(<Button disabled>Click me</Button>);
		expect(screen.getByRole('button')).toHaveAttribute('aria-disabled', 'true');
	});

	it('sets aria-disabled when loading', () => {
		render(<Button loading>Click me</Button>);
		expect(screen.getByRole('button')).toHaveAttribute('aria-disabled', 'true');
	});
});
