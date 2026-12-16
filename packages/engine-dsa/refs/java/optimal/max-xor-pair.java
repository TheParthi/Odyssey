import java.util.*;

class BitNode {
    BitNode[] child = new BitNode[2];
}

class Solution {
    static final int BITS = 6;

    public int solve(int[] nums) {
        BitNode root = new BitNode();
        for (int x : nums) {
            BitNode node = root;
            for (int b = BITS - 1; b >= 0; b--) {
                int bit = (x >> b) & 1;
                if (node.child[bit] == null) node.child[bit] = new BitNode();
                node = node.child[bit];
            }
        }
        int best = 0;
        for (int x : nums) {
            BitNode node = root;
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
            best = Math.max(best, xor);
        }
        return best;
    }
}
