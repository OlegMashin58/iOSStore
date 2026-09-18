interface IPlayIconProps {
  width?: string
  height?: string
  stroke?: string
  className?: string
}

export const PlayIcon = ({
  width = '18',
  height = '18',
  stroke = '#25211e',
  className = '',
}: IPlayIconProps) => {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="12" cy="12" r="9.25" stroke={stroke} strokeWidth="1.5" />
      <path d="M10 8.8V15.2L15.6 12L10 8.8Z" fill={stroke} />
    </svg>
  )
}
