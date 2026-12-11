/**
 * A controller that provides an implementation for `Attachable` elements.
 *
 * @example
 * ```ts
 * class MyElement extends LitElement implements Attachable {
 *   get control() { return this.attachableController.control; }
 *
 *   private readonly attachableController = new AttachableController(
 *     this,
 *     (previousControl, newControl) => {
 *       previousControl?.removeEventListener('click', this.handleClick);
 *       newControl?.addEventListener('click', this.handleClick);
 *     }
 *   );
 *
 *   // Implement remaining `Attachable` properties/methods that call the
 *   // controller's properties/methods.
 * }
 * ```
 */
export declare class AttachableController {
    host: any;
    onControlChange: any;
    currentControl: any;
    get htmlFor(): any;
    set htmlFor(htmlFor: any);
    get control(): any;
    set control(control: any);
    /**
     * Creates a new controller for an `Attachable` element.
     *
     * @param host The `Attachable` element.
     * @param onControlChange A callback with two parameters for the previous and
     *     next control. An `Attachable` element may perform setup or teardown
     *     logic whenever the control changes.
     */
    constructor(host: any, onControlChange: any);
    attach(control: any): void;
    detach(): void;
    /** @private */
    private hostConnected;
    /** @private */
    private hostDisconnected;
    setCurrentControl(control: any): void;
}
