export class PhoneAlert {
  private state: "inactive" | "pending" | "available" = "inactive";
  private timer?: ReturnType<typeof setTimeout>;

  constructor(
    private readonly display: (available: boolean, announce: boolean) => void,
  ) {}

  sync(unread: boolean, delay: number) {
    if (!unread) {
      this.clear();
    } else if (this.state === "inactive") {
      this.state = "pending";
      if (delay) this.timer = setTimeout(() => this.arrive(), delay);
      else this.arrive(false);
    }
  }

  arrive(announce = true) {
    if (this.state !== "pending") return;
    clearTimeout(this.timer);
    this.timer = undefined;
    this.state = "available";
    this.display(true, announce);
  }

  clear() {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (this.state === "available") this.display(false, false);
    this.state = "inactive";
  }
}
