import {
  KeyboardSensor,
  PointerActivationConstraints,
  PointerSensor,
} from '@dnd-kit/dom'

const controlSelector =
  'button, a[href], input, label, select, textarea, [contenteditable="true"], [role="button"], [role="checkbox"], [role="switch"]'

export const isAppRowControl = (target: EventTarget | null) => {
  const control =
    target instanceof Element ? target.closest(controlSelector) : null

  return control !== null && !control.hasAttribute('data-app-row-select')
}

export const appRowSensors = [
  PointerSensor.configure({
    activatorElements: (source) => [source.element],
    preventActivation: (event, source) =>
      isAppRowControl(event.target) &&
      !(event.target instanceof Node && source.handle?.contains(event.target)),
    activationConstraints: (event) =>
      event.pointerType === 'touch'
        ? [new PointerActivationConstraints.Delay({ value: 250, tolerance: 5 })]
        : [new PointerActivationConstraints.Distance({ value: 5 })],
  }),
  KeyboardSensor,
]
