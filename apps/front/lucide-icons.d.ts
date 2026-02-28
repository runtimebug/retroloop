// Type declarations for Lucide React icons (direct ESM imports)
// This resolves TypeScript errors when importing individual icons

declare module 'lucide-react/dist/esm/icons/*' {
	import { LucideIcon } from 'lucide-react';
	const icon: LucideIcon;
	export default icon;
}
