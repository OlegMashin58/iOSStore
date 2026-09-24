import styles from './stepArrow.module.less'

export const StepArrow = () => {
  return (
    <div className={styles.arrow} aria-hidden>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path
          d="M5 12h14M13 6l6 6-6 6"
          stroke="#a97858"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  )
}
