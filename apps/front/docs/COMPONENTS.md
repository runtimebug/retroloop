# Component Documentation

## UI Components

### Button

Primary action button with variants, sizes, icons, and loading state.

```tsx
import { Button } from '@/components/ui/button';

// Variants
<Button variant="primary">Primary</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="ghost">Ghost</Button>
<Button variant="danger">Danger</Button>
<Button variant="outline">Outline</Button>

// Sizes
<Button size="sm">Small</Button>
<Button size="md">Medium</Button>
<Button size="lg">Large</Button>

// With icons
<Button leftIcon={<Plus />}>Create</Button>
<Button rightIcon={<ArrowRight />}>Next</Button>

// Loading state
<Button loading>Saving...</Button>

// Full width
<Button fullWidth>Full Width</Button>
```

**Props:** `variant`, `size`, `loading`, `leftIcon`, `rightIcon`, `fullWidth`, `disabled`, `className`, `onClick`, `type`, `form`, `name`, `value`, `ariaLabel`

### Card

Container component with variants, padding options, and hover effects.

```tsx
import { Card, CardHeader, CardContent, CardFooter, AnimatedCard } from '@/components/ui/card';

<Card variant="default" hover>
	<CardHeader title="Title" description="Description" action={<Button size="sm">Edit</Button>} />
	<CardContent>Content</CardContent>
	<CardFooter align="between">Footer</CardFooter>
</Card>

// Animated entrance (for lists)
<AnimatedCard index={0} hover>Content</AnimatedCard>
```

**Card props:** `variant` (`'default'` | `'outlined'` | `'elevated'`), `padding` (`'none'` | `'sm'` | `'md'` | `'lg'`), `hover`
**CardHeader props:** `title`, `description`, `action` (ReactNode)
**CardFooter props:** `align` (`'left'` | `'center'` | `'right'` | `'between'`)

### Input

Form input with label, error, hint, and icon support. Forwards ref.

```tsx
import { Input } from '@/components/ui/input';

<Input
	label="Email"
	type="email"
	placeholder="you@example.com"
	error={errors.email}
	hint="We'll never share your email"
	leftIcon={<Mail />}
	rightIcon={<Check />}
	required
/>;
```

**Props:** `label`, `error`, `hint`, `leftIcon`, `rightIcon`, plus all standard `InputHTMLAttributes`

### Modal

Accessible modal dialog with animations, portal rendering, and keyboard support (Escape to close).

```tsx
import { Modal } from '@/components/ui/modal';

<Modal
	isOpen={isOpen}
	onClose={onClose}
	title="Modal Title"
	description="Modal description"
	size="md"
	footer={<Button>Save</Button>}
	closeOnOverlayClick={true}
	showCloseButton={true}
>
	Content
</Modal>;
```

**Props:** `isOpen`, `onClose`, `title`, `description`, `size` (`'sm'` | `'md'` | `'lg'` | `'xl'`), `footer`, `closeOnOverlayClick`, `showCloseButton`

### DropdownMenu

Animated dropdown menu with click-outside detection.

```tsx
import {
	DropdownMenu,
	DropdownMenuItem,
	DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

<DropdownMenu trigger={<Button variant="ghost">Options</Button>} align="right">
	<DropdownMenuItem onClick={handleEdit}>Edit</DropdownMenuItem>
	<DropdownMenuSeparator />
	<DropdownMenuItem onClick={handleDelete} destructive>
		Delete
	</DropdownMenuItem>
</DropdownMenu>;
```

**DropdownMenu props:** `trigger` (ReactNode), `align` (`'left'` | `'right'`)
**DropdownMenuItem props:** `onClick`, `destructive`, `disabled`

### SkipLink

Accessibility component for keyboard navigation — skip to main content link.

```tsx
import { SkipLink } from '@/components/ui/skip-link';

<SkipLink />;
```

## Retro Components

### RetroCard

Displays a retrospective with status badge and action callbacks.

```tsx
import { RetroCard } from '@/components/retro/retro-card';

<RetroCard
	retro={retrospective}
	onDelete={handleDelete}
	onRename={handleRename}
	onComplete={handleComplete}
	canDelete={true}
	canRename={true}
	canComplete={false}
/>;
```

### CreateRetroModal

Two-step modal for creating retrospectives with template selection.

```tsx
import { CreateRetroModal } from '@/components/retro/create-retro-modal';

<CreateRetroModal
	isOpen={isOpen}
	onClose={onClose}
	onCreate={async (data) => {
		// data: { title, templateId, timerMinutes, maxVotesPerUser }
	}}
	workspaceId="ws-1"
/>;
```

### TemplateSelector

Template picker for retrospective creation (mad-sad-glad, 4ls, start-stop-continue).

```tsx
import { TemplateSelector, RETRO_TEMPLATES } from '@/components/retro/template-selector';
```

### RetroSettingsModal

Settings modal for editing retrospective configuration.

```tsx
import { RetroSettingsModal } from '@/components/retro/retro-settings-modal';
```

### ActionItemsPanel / ActionItemsSideNav

Action items management within a retrospective.

```tsx
import { ActionItemsPanel } from '@/components/retro/action-items-panel';
import { ActionItemsSideNav } from '@/components/retro/action-items-side-nav';
```

### CardSearchFilter

Search and filter cards within a retrospective board.

```tsx
import { CardSearchFilter } from '@/components/retro/card-search-filter';
```

## Hooks

### useForm

Form state management with validation, submission, and field-level errors.

```tsx
import { useForm } from '@/hooks/use-form';

const { values, errors, touched, isSubmitting, isValid, handleChange, handleBlur, handleSubmit, setFieldError, reset } = useForm({
	initialValues: { email: '' },
	validationRules: {
		email: { required: true, pattern: /.../ },
	},
	onSubmit: async (values) => { ... },
});
```

### useUndo

Undo/redo system for card actions (30-second window).

```tsx
import { useUndo } from '@/hooks/use-undo';

const { addAction, undo, redo, clear, canUndo, canRedo, lastAction, historySize } = useUndo();
```

### useKeyboardNavigation

Keyboard shortcuts for retro board navigation.

```tsx
import { useKeyboardNavigation } from '@/hooks/use-keyboard-navigation';

const { isEnabled, setIsEnabled, showShortcuts, setShowShortcuts, showKeyboardShortcuts } =
	useKeyboardNavigation();
```

### useOnboarding

Onboarding tour state management.

```tsx
import { useOnboarding } from '@/hooks/use-onboarding';
```
