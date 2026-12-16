struct QNode {
    int val;
    QNode* next = nullptr;
    QNode(int v) : val(v) {}
};

class Solution {
    QNode* head = nullptr;
public:
    Solution() {
    }

    void push(int x) {
        QNode* node = new QNode(x);
        if (head == nullptr) {
            head = node;
        } else {
            QNode* cur = head;
            while (cur->next != nullptr) cur = cur->next;
            cur->next = node;
        }
    }

    int peek() {
        return head == nullptr ? -1 : head->val;
    }

    int pop() {
        if (head == nullptr) return -1;
        QNode* old = head;
        int v = old->val;
        head = head->next;
        delete old;
        return v;
    }

    int size() {
        int n = 0;
        for (QNode* c = head; c != nullptr; c = c->next) n++;
        return n;
    }

    bool isEmpty() {
        return head == nullptr;
    }
};
