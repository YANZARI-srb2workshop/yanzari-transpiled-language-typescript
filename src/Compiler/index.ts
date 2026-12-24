const Message: string = `The CLI for this will come soon
once I’ve finished everything.`;
const Sign: string = `- by Yanzari.`;

const TotalToComplete: number = 100
const HowCompleteIsIt: number = 1
const Completed = "█"
const Uncompleted = "░"

/**
 * Displays the message in the console.
 * @returns {void}
 */
function ShowMessage() {
  console.log(Message);
  console.log("");
  console.log(Sign);
  console.log("-".repeat(Sign.length))
  console.log("Total Completed:")
  if ((HowCompleteIsIt-TotalToComplete)<=(0-TotalToComplete)) {
    console.log(`0% ${Uncompleted.repeat(TotalToComplete)} ${TotalToComplete}%`)
  } else if (HowCompleteIsIt-TotalToComplete<TotalToComplete && HowCompleteIsIt-TotalToComplete<=0) {
    console.log(`${HowCompleteIsIt}% ${Completed.repeat(HowCompleteIsIt+Math.floor(Math.log10(HowCompleteIsIt))) + Uncompleted.repeat(TotalToComplete-(HowCompleteIsIt))} ${TotalToComplete}%`)
  } else {
    console.log(`${TotalToComplete}% ${Completed.repeat(TotalToComplete-1)} ${TotalToComplete}%`)
  }
}
ShowMessage();
