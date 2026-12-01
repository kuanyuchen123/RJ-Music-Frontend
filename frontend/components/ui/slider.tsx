import { Slider as SliderPrimitive } from "@base-ui/react/slider"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const controlVariants = cva(
  "relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col",
  {
    variants: {
      variant: { default: "", scrubber: "h-11", line: "h-5" },
    },
    defaultVariants: { variant: "default" },
  }
)

const trackVariants = cva(
  "relative grow overflow-hidden select-none data-horizontal:w-full data-vertical:h-full",
  {
    variants: {
      variant: {
        default:
          "rounded-full bg-muted data-horizontal:h-1 data-vertical:w-1",
        scrubber: "rounded-full bg-border data-horizontal:h-0.5",
        line: "bg-border data-horizontal:h-0.5",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

const rangeVariants = cva(
  "select-none data-horizontal:h-full data-vertical:w-full",
  {
    variants: {
      variant: {
        default: "bg-primary",
        scrubber: "bg-transparent",
        line: "bg-primary",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

// Keyboard focus lands on the input inside the thumb, hence has-[...].
const thumbVariants = cva(
  "relative block shrink-0 transition-[color,box-shadow,opacity] select-none after:absolute after:-inset-2 has-[:focus-visible]:ring-3 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "size-3 rounded-full border border-ring bg-white ring-ring/50 hover:ring-3 active:ring-3",
        scrubber:
          "h-1 w-8 rounded-full bg-primary ring-ring/50 after:-inset-y-5",
        line: "size-2.5 rounded-full bg-primary opacity-0 ring-ring/50 group-hover/slider:opacity-100 has-[:focus-visible]:opacity-100 data-dragging:opacity-100",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

function Slider({
  className,
  variant,
  defaultValue,
  value,
  min = 0,
  max = 100,
  getAriaLabel,
  getAriaValueText,
  ...props
}: SliderPrimitive.Root.Props &
  VariantProps<typeof controlVariants> &
  Pick<SliderPrimitive.Thumb.Props, "getAriaLabel" | "getAriaValueText">) {
  const _values = Array.isArray(value)
    ? value
    : Array.isArray(defaultValue)
      ? defaultValue
      : [min, max]

  return (
    <SliderPrimitive.Root
      className={cn("group/slider data-horizontal:w-full data-vertical:h-full", className)}
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      thumbAlignment="edge"
      {...props}
    >
      <SliderPrimitive.Control className={controlVariants({ variant })}>
        <SliderPrimitive.Track
          data-slot="slider-track"
          className={trackVariants({ variant })}
        >
          <SliderPrimitive.Indicator
            data-slot="slider-range"
            className={rangeVariants({ variant })}
          />
        </SliderPrimitive.Track>
        {Array.from({ length: _values.length }, (_, index) => (
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            key={index}
            getAriaLabel={getAriaLabel}
            getAriaValueText={getAriaValueText}
            className={thumbVariants({ variant })}
          />
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  )
}

export { Slider }
