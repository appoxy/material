/**
 * Creates a bubbling composed event signaling that a selectable menu item was activated.
 */
export declare function createSelectMenuItemEvent(item: any, originalEvent: any): CustomEvent<{
    item: any;
    originalEvent: any;
}>;
/**
 * A controller that provides most functionality of an element that implements
 * the MenuItem interface.
 */
export declare class MenuItemController {
    host: any;
    internalTypeaheadText: any;
    /**
     * Bind this click listener to the interactive element. Handles selection
     * and closing the menu.
     */
    onClick: (event: any) => void;
    /**
     * Bind this keydown listener to the interactive element. Handles selection
     * and closing the menu.
     */
    onKeydown: (event: any) => void;
    getHeadlineElements: any;
    getSupportingTextElements: any;
    getDefaultElements: any;
    getInteractiveElement: any;
    /**
     * @param host The MenuItem in which to attach this controller to.
     * @param config The object that configures this controller's behavior.
     */
    constructor(host: any, config: any);
    /**
     * Whether the host item represents a checkable menu item (single or multi-select).
     */
    get isCheckable(): boolean;
    /**
     * The text that is selectable via typeahead. If not set, defaults to the
     * innerText of the item slotted into the `"headline"` slot, and if there are
     * no slotted elements into headline, then it checks the _default_ slot, and
     * then the `"supporting-text"` slot if nothing is in _default_.
     */
    get typeaheadText(): any;
    /**
     * The recommended tag name to render as the list item.
     */
    get tagName(): "a" | "button" | "li";
    /**
     * The recommended role of the menu item.
     */
    get role(): any;
    hostConnected(): void;
    hostUpdate(): void;
    /**
     * Use to set the typeaheadText when it changes.
     */
    setTypeaheadText(text: any): void;
}
