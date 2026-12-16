struct SNode {
    int val;
    SNode* next;
    SNode(int v, SNode* n) : val(v), next(n) {}
};

int solve(vector<int>& a, vector<int>& b, vector<int>& shared) {
    SNode* common = nullptr;
    for (int i = (int)shared.size() - 1; i >= 0; i--) common = new SNode(shared[i], common);
    SNode* headA = common;
    SNode* headB = common;
    for (int i = (int)a.size() - 1; i >= 0; i--) headA = new SNode(a[i], headA);
    for (int i = (int)b.size() - 1; i >= 0; i--) headB = new SNode(b[i], headB);
    int lenA = 0, lenB = 0;
    for (SNode* p = headA; p; p = p->next) lenA++;
    for (SNode* p = headB; p; p = p->next) lenB++;
    SNode* pa = headA;
    SNode* pb = headB;
    while (lenA > lenB) { pa = pa->next; lenA--; }
    while (lenB > lenA) { pb = pb->next; lenB--; }
    while (pa != pb) { pa = pa->next; pb = pb->next; }
    return pa ? pa->val : -1;
}
