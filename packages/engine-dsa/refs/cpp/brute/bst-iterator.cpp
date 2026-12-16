class Solution {
    vector<int> vals;
    size_t i = 0;

    void walk(TreeNode* node) {
        if (!node) return;
        walk(node->left);
        vals.push_back(node->val);
        walk(node->right);
    }
public:
    Solution(TreeNode* tree) {
        walk(tree);
    }

    int next() {
        return vals[i++];
    }

    bool hasNext() {
        return i < vals.size();
    }
};
