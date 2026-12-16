struct SNode {
    int val;
    SNode* next = nullptr;
    SNode(int v) : val(v) {}
};

class Solution {
    SNode* head = nullptr;

    pair<SNode*, SNode*> tail() {
        SNode* prev = nullptr;
        SNode* last = head;
        while (last != nullptr && last->next != nullptr) {
            prev = last;
            last = last->next;
        }
        return {prev, last};
    }
public:
    Solution() {
    }

    void push(int x) {
        SNode* last = tail().second;
        SNode* node = new SNode(x);
        if (last == nullptr) head = node;
        else last->next = node;
    }

    int top() {
        SNode* last = tail().second;
        return last == nullptr ? -1 : last->val;
    }

    int pop() {
        auto [prev, last] = tail();
        if (last == nullptr) return -1;
        if (prev != nullptr) prev->next = nullptr;
        else head = nullptr;
        int v = last->val;
        delete last;
        return v;
    }

    int size() {
        int n = 0;
        for (SNode* c = head; c != nullptr; c = c->next) n++;
        return n;
    }

    bool isEmpty() {
        return head == nullptr;
    }
};
