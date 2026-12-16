struct SNode {
    int val;
    SNode* next = nullptr;
    SNode(int v) : val(v) {}
};

class Solution {
    SNode* head = nullptr;
    SNode* tail = nullptr;
    int count = 0;

public:
    Solution() {
    }

    void push(int x) {
        SNode* node = new SNode(x);
        if (!tail) head = node;
        else tail->next = node;
        tail = node;
        count++;
    }

    int peek() {
        return head ? head->val : -1;
    }

    int pop() {
        if (!head) return -1;
        SNode* old = head;
        int v = old->val;
        head = head->next;
        delete old;
        count--;
        if (!head) tail = nullptr;
        return v;
    }

    int size() {
        return count;
    }

    bool isEmpty() {
        return head == nullptr;
    }
};
