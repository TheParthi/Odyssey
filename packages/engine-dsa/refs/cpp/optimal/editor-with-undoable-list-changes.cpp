struct UndoNode { int val; UndoNode* next; };

struct UndoLinkedList {
    UndoNode* head = nullptr;
    int count = 0;
    vector<array<int, 3>> history;

    string insertNode(int i, int x) {
        if (i < 0 || i > count) return "INVALID";
        place(i, x);
        history.push_back({0, i, x});
        return "";
    }
    string deleteNode(int i) {
        if (i < 0 || i >= count) return "INVALID";
        int x = cut(i);
        history.push_back({1, i, x});
        return "";
    }
    string undo() {
        if (history.empty()) return "EMPTY HISTORY";
        auto last = history.back(); history.pop_back();
        if (last[0] == 0) cut(last[1]); else place(last[1], last[2]);
        return "";
    }
    string printList() {
        string s;
        for (UndoNode* nd = head; nd; nd = nd->next) { if (!s.empty()) s += ' '; s += to_string(nd->val); }
        return s;
    }
    void place(int i, int x) {
        if (i == 0) head = new UndoNode{x, head};
        else {
            UndoNode* prev = head;
            for (int k = 1; k < i; k++) prev = prev->next;
            prev->next = new UndoNode{x, prev->next};
        }
        count++;
    }
    int cut(int i) {
        int x;
        UndoNode* gone;
        if (i == 0) { gone = head; x = head->val; head = head->next; }
        else {
            UndoNode* prev = head;
            for (int k = 1; k < i; k++) prev = prev->next;
            gone = prev->next;
            x = gone->val;
            prev->next = gone->next;
        }
        delete gone;
        count--;
        return x;
    }
};

vector<string> solve(vector<Op>& ops) {
    UndoLinkedList ed;
    vector<string> out;
    for (auto& op : ops) {
        if (op.op == "INSERT") out.push_back(ed.insertNode(*op.a1, *op.a2));
        else if (op.op == "DELETE") out.push_back(ed.deleteNode(*op.a1));
        else if (op.op == "UNDO") out.push_back(ed.undo());
        else out.push_back(ed.printList());
    }
    return out;
}
