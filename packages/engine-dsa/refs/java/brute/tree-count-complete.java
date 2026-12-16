import java.util.*;

class Solution {
    private int count(int[] tree, int i) {
        if (i >= tree.length) return 0;
        return 1 + count(tree, 2 * i + 1) + count(tree, 2 * i + 2);
    }

    public int solve(int[] tree) {
        return count(tree, 0);
    }
}
