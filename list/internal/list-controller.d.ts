/**
 * Default keys that trigger navigation.
 */
export declare const NavigableKeys: {
    ArrowDown: string;
    ArrowLeft: string;
    ArrowUp: string;
    ArrowRight: string;
    Home: string;
    End: string;
};
/**
 * A controller that handles list keyboard navigation and item management.
 */
export declare class ListController {
    /**
     * Handles keyboard navigation. Should be bound to the node that will act as
     * the List.
     */
    handleKeydown: (event: any) => void;
    /**
     * Listener to be bound to the `deactivate-items` item event.
     */
    onDeactivateItems: () => void;
    /**
     * Listener to be bound to the `request-activation` item event..
     */
    onRequestActivation: (event: any) => void;
    /**
     * Listener to be bound to the `slotchange` event for the slot that renders
     * the items.
     */
    onSlotchange: () => void;
    isItem: any;
    getPossibleItems: any;
    isRtl: any;
    deactivateItem: any;
    activateItem: any;
    isNavigableKey: any;
    isActivatable: any;
    wrapNavigation: any;
    constructor(config: any);
    /**
     * The items being managed by the list. Additionally, attempts to see if the
     * object has a sub-item in the `.item` property.
     */
    get items(): any[];
    /**
     * Activates the next item in the list. If at the end of the list, the first
     * item will be activated.
     *
     * @return The activated list item or `null` if there are no items.
     */
    activateNextItem(): any;
    /**
     * Activates the previous item in the list. If at the start of the list, the
     * last item will be activated.
     *
     * @return The activated list item or `null` if there are no items.
     */
    activatePreviousItem(): any;
    get slotItems(): any;
}
