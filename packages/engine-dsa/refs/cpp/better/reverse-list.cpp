ListNode* rev(ListNode* node) {
    if (!node || !node->next) return node;
    ListNode* newHead = rev(node->next);
    node->next->next = node;
    node->next = nullptr;
    return newHead;
}

ListNode* solve(ListNode* head) {
    return rev(head);
}
