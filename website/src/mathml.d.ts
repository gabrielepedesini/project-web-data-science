import type {DetailedHTMLProps, HTMLAttributes} from 'react'

type MathElement = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
  display?: string
  accent?: string
  mathvariant?: string
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      math: MathElement
      mrow: MathElement
      msub: MathElement
      mover: MathElement
      mi: MathElement
      mo: MathElement
      mn: MathElement
      munderover: MathElement
      mfrac: MathElement
      msqrt: MathElement
      msup: MathElement
    }
  }
}
