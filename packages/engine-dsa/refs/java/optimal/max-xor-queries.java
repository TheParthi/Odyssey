import java.util.*;

class XorNode {
    XorNode[] child = new XorNode[2];
}

class Solution {
    static final int BITS = 6;

    public int[] solve(int[] nums, int[][] queries) {
        int[] sorted = nums.clone();
        Arrays.sort(sorted);
        Integer[] order = new Integer[queries.length];
        for (int i = 0; i < order.length; i++) order[i] = i;
        Arrays.sort(order, (p, q) -> Integer.compare(queries[p][1], queries[q][1]));
        XorNode root = new XorNode();
        int[] ans = new int[queries.length];
        Arrays.fill(ans, -1);
        int k = 0;
        for (int q : order) {
            int x = queries[q][0], m = queries[q][1];
            while (k < sorted.length && sorted[k] <= m) {
                XorNode cur = root;
                for (int b = BITS - 1; b >= 0; b--) {
                    int bit = (sorted[k] >> b) & 1;
                    if (cur.child[bit] == null) cur.child[bit] = new XorNode();
                    cur = cur.child[bit];
                }
                k++;
            }
            if (k == 0) continue;
            XorNode node = root;
            int xor = 0;
            for (int b = BITS - 1; b >= 0; b--) {
                int want = 1 - ((x >> b) & 1);
                if (node.child[want] != null) {
                    xor |= 1 << b;
                    node = node.child[want];
                } else {
                    node = node.child[1 - want];
                }
            }
            ans[q] = xor;
        }
        return ans;
    }
}
