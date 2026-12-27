import React from 'react';
import {
  Home,
  ReceiptText,
  Wallet,
  Settings,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Sun,
  Moon,
  ArrowLeftRight,
  ShoppingBasket,
  Flame,
  Droplets,
  Wrench,
  PieChart,
  Users,
  MoreHorizontal,
  Paperclip,
  X,
  Check,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  Search,
  SearchX,
  Calendar,
  Lock,
  User,
  UserPlus,
  UserMinus,
  Phone,
  Delete,
  Camera,
  CameraOff,
  Upload,
  Trash2,
  Pencil,
  Download,
  KeyRound,
  LogOut,
  BadgeCheck,
  MessageCircle,
  RefreshCw,
  LayoutGrid,
  Calculator,
  HelpCircle,
} from 'lucide-react';

export type IconName =
  | 'home'
  | 'receipt_long'
  | 'account_balance_wallet'
  | 'settings'
  | 'add'
  | 'chevron_left'
  | 'chevron_right'
  | 'expand_more'
  | 'light_mode'
  | 'dark_mode'
  | 'swap_horiz'
  | 'shopping_basket'
  | 'local_fire_department'
  | 'water_drop'
  | 'build'
  | 'home_repair_service'
  | 'pie_chart'
  | 'groups'
  | 'more_horiz'
  | 'attach_file'
  | 'close'
  | 'check'
  | 'check_circle'
  | 'error'
  | 'warning'
  | 'info'
  | 'search'
  | 'search_off'
  | 'calendar_today'
  | 'lock'
  | 'lock_clock'
  | 'person'
  | 'person_add'
  | 'person_off'
  | 'call'
  | 'backspace'
  | 'photo_camera'
  | 'add_a_photo'
  | 'no_photography'
  | 'upload'
  | 'delete'
  | 'delete_forever'
  | 'edit'
  | 'file_download'
  | 'key'
  | 'logout'
  | 'verified'
  | 'chat'
  | 'sync'
  | 'workspaces'
  | 'calculate'
  | 'help';

const ICON_MAP: Record<IconName, React.ComponentType<React.SVGProps<SVGSVGElement> & { size?: number | string; strokeWidth?: number | string }>> = {
  home: Home,
  receipt_long: ReceiptText,
  account_balance_wallet: Wallet,
  settings: Settings,
  add: Plus,
  chevron_left: ChevronLeft,
  chevron_right: ChevronRight,
  expand_more: ChevronDown,
  light_mode: Sun,
  dark_mode: Moon,
  swap_horiz: ArrowLeftRight,
  shopping_basket: ShoppingBasket,
  local_fire_department: Flame,
  water_drop: Droplets,
  build: Wrench,
  home_repair_service: Wrench,
  pie_chart: PieChart,
  groups: Users,
  more_horiz: MoreHorizontal,
  attach_file: Paperclip,
  close: X,
  check: Check,
  check_circle: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
  search: Search,
  search_off: SearchX,
  calendar_today: Calendar,
  lock: Lock,
  lock_clock: Lock,
  person: User,
  person_add: UserPlus,
  person_off: UserMinus,
  call: Phone,
  backspace: Delete,
  photo_camera: Camera,
  add_a_photo: Camera,
  no_photography: CameraOff,
  upload: Upload,
  delete: Trash2,
  delete_forever: Trash2,
  edit: Pencil,
  file_download: Download,
  key: KeyRound,
  logout: LogOut,
  verified: BadgeCheck,
  chat: MessageCircle,
  sync: RefreshCw,
  workspaces: LayoutGrid,
  calculate: Calculator,
  help: HelpCircle,
};

interface AppIconProps {
  name: string;
  size?: number;
  strokeWidth?: number;
  filled?: boolean;
  className?: string;
}

export const AppIcon: React.FC<AppIconProps> = ({
  name,
  size = 20,
  strokeWidth = 1.9,
  filled = false,
  className = '',
}) => {
  const Component = ICON_MAP[name as IconName] || HelpCircle;
  return (
    <Component
      size={size}
      strokeWidth={filled ? 2.2 : strokeWidth}
      fill={filled ? 'currentColor' : 'none'}
      fillOpacity={filled ? 0.16 : undefined}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
};
