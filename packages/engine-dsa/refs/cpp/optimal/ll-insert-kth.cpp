struct Node {
    int val;
    Node* next;
};

vector<int> solve(vector<int>& values, int x, int k) {
    Node* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new Node{values[i], head};
    if (k == 1) {
        head = new Node{x, head};
    } else {
        Node* prev = head;
        for (int s = 1; s < k - 1; s++) prev = prev->next;
        prev->next = new Node{x, prev->next};
    }
    vector<int> out;
    for (Node* cur = head; cur != nullptr; cur = cur->next) out.push_back(cur->val);
    return out;
}
