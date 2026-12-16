class Solution {
    struct Node { vector<string> rec; Node* prev; Node* next; };
    Node* head = nullptr;
    Node* tail = nullptr;
    int size = 0;

    static string joinRec(const vector<string>& r) {
        string s;
        for (size_t i = 0; i < r.size(); i++) { if (i) s += ','; s += r[i]; }
        return s;
    }

public:
    Solution() {
    }

    string count() {
        return to_string(size);
    }

    string addBack(string& a1, string& a2, string& a3, string& a4, int a5, string& a6) {
        Node* node = new Node{{a1, a2, a3, a4, to_string(a5), a6}, tail, nullptr};
        if (!tail) head = node; else tail->next = node;
        tail = node;
        size++;
        return "null";
    }

    string addFront(string& a1, string& a2, string& a3, string& a4, int a5, string& a6) {
        Node* node = new Node{{a1, a2, a3, a4, to_string(a5), a6}, nullptr, head};
        if (!head) tail = node; else head->prev = node;
        head = node;
        size++;
        return "null";
    }

    vector<string> printForward() {
        vector<string> lines;
        for (Node* n = head; n; n = n->next) lines.push_back(joinRec(n->rec));
        if (lines.empty()) lines.push_back("EMPTY");
        return lines;
    }

    vector<string> printReverse() {
        vector<string> lines;
        for (Node* n = tail; n; n = n->prev) lines.push_back(joinRec(n->rec));
        if (lines.empty()) lines.push_back("EMPTY");
        return lines;
    }

    string removeBack() {
        if (!tail) return "UNDERFLOW";
        Node* gone = tail;
        tail = gone->prev;
        if (!tail) head = nullptr; else tail->next = nullptr;
        size--;
        string id = gone->rec[0];
        delete gone;
        return id;
    }

    string removeFront() {
        if (!head) return "UNDERFLOW";
        Node* gone = head;
        head = gone->next;
        if (!head) tail = nullptr; else head->prev = nullptr;
        size--;
        string id = gone->rec[0];
        delete gone;
        return id;
    }
};
