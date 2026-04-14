interface Props {
  online: boolean;
  size?: 'sm' | 'md';
}

export default function OnlineIndicator({ online, size = 'sm' }: Props) {
  const sizeClass = size === 'sm' ? 'w-2.5 h-2.5' : 'w-3 h-3';
  return (
    <span
      className={`${sizeClass} rounded-full inline-block ${
        online ? 'bg-green-500' : 'bg-gray-500'
      }`}
    />
  );
}
