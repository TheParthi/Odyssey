class ArrayModifierBrute {
    vector<int> arr;

public:
    ArrayModifierBrute(const vector<int>& nums) : arr(nums) {}

    void insertAtBeginning(int val) { insertAtPosition(val, 1); }

    void insertAtEnd(int val) { insertAtPosition(val, arr.size() + 1); }

    void insertAtPosition(int val, int pos) {
        vector<int> next;
        for (int k = 0; k < (int)arr.size(); k++) {
            if (k == pos - 1) next.push_back(val);
            next.push_back(arr[k]);
        }
        if (pos == (int)arr.size() + 1) next.push_back(val);
        arr = next;
    }

    vector<int> getArray() const { return arr; }
};

vector<vector<int>> solve(vector<int>& nums, vector<Op>& ops) {
    ArrayModifierBrute box(nums);
    vector<vector<int>> out;
    for (auto& o : ops) {
        if (o.op == "begin") box.insertAtBeginning(o.a1);
        else if (o.op == "end") box.insertAtEnd(o.a1);
        else box.insertAtPosition(o.a1, o.a2);
        out.push_back(box.getArray());
    }
    return out;
}
