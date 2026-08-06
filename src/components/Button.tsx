import { TouchableOpacity, Text, type TouchableOpacityProps } from 'react-native';

type ButtonProps = TouchableOpacityProps & {
  title: string;
  variant?: 'primary' | 'secondary' | 'danger';
  className?: string;
};

export function Button({ title, variant = 'primary', className = '', ...props }: ButtonProps) {
  const variantClasses = {
    primary: 'bg-blue-600 active:bg-blue-700',
    secondary: 'bg-gray-600 active:bg-gray-700',
    danger: 'bg-red-600 active:bg-red-700',
  };

  return (
    <TouchableOpacity
      className={`py-3 px-6 rounded-lg ${variantClasses[variant]} ${className}`}
      {...props}
    >
      <Text className="text-white text-center font-semibold">{title}</Text>
    </TouchableOpacity>
  );
}
