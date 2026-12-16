struct SNode {
    int val;
    SNode* next;
    SNode(int v, SNode* n) : val(v), next(n) {}
};

class Solution {
    SNode* head = nullptr;
    int count = 0;

public:
    Solution() {
    }

    void push(int x) {
        head = new SNode(x, head);
        count++;
    }

    int top() {
        return head ? head->val : -1;
    }

    int pop() {
        if (!head) return -1;
        SNode* old = head;
        int v = old->val;
        head = head->next;
        delete old;
        count--;
        return v;
    }

    int size() {
        return count;
    }

    bool isEmpty() {
        return head == nullptr;
    }
};
