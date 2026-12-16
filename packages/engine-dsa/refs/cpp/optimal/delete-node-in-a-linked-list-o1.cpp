struct Node1 {
    int val;
    Node1* next;
    Node1(int v, Node1* n) : val(v), next(n) {}
};

vector<int> solve(vector<int>& values, int pos) {
    Node1* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new Node1(values[i], head);
    Node1* node = head;
    for (int k = 0; k < pos; k++) node = node->next;
    Node1* after = node->next;
    node->val = after->val;
    node->next = after->next;
    delete after;
    vector<int> out;
    while (head) { out.push_back(head->val); Node1* t = head; head = head->next; delete t; }
    return out;
}
