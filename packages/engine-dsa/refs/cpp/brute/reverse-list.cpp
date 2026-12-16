ListNode* solve(ListNode* head) {
    vector<int> stack;
    for (ListNode* cur = head; cur; cur = cur->next) stack.push_back(cur->val);
    for (ListNode* cur = head; cur; cur = cur->next) { cur->val = stack.back(); stack.pop_back(); }
    return head;
}
