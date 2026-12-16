class Solution {
    vector<TreeNode*> stack;

    void pushLeft(TreeNode* node) {
        while (node) {
            stack.push_back(node);
            node = node->left;
        }
    }

public:
    Solution(TreeNode* tree) {
        pushLeft(tree);
    }

    int next() {
        TreeNode* node = stack.back();
        stack.pop_back();
        pushLeft(node->right);
        return node->val;
    }

    bool hasNext() {
        return !stack.empty();
    }
};
