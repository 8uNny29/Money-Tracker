import { TouchableOpacity, Text, type TouchableOpacityProps } from 'react-native';

type ButtonProps = TouchableOpacityProps & {
  title: string;
  variant?: 'primary' | 'secondary' | 'danger';
  className?: string;
};

export function Button({ title, variant = 'primary', className = '', ...props }: ButtonProps) {
  const variantClasses = {
    primary: 'bg-primary-600 active:bg-primary-700',
    secondary: 'bg-gray-600 active:bg-gray-700',
    danger: 'bg-danger active:bg-danger-dark',
  };

  return (
    <TouchableOpacity
      className={`py-3 px-6 rounded-button ${variantClasses[variant]} ${className}`}
      {...props}
    >
      <Text className="text-white text-center font-semibold">{title}</Text>
    </TouchableOpacity>
  );
}
