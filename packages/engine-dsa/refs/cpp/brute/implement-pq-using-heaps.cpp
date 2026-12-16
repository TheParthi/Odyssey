class Solution {
    vector<int> items;
    int best() {
        int at = 0;
        for (int k = 1; k < (int)items.size(); k++) if (items[k] > items[at]) at = k;
        return at;
    }
public:
    Solution() {
    }

    void push(int a1) {
        items.push_back(a1);
    }

    int top() {
        return items[best()];
    }

    void pop() {
        items.erase(items.begin() + best());
    }

    bool empty() {
        return items.empty();
    }
};
