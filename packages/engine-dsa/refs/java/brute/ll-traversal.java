import java.util.*;

class TNode {
    int val;
    TNode next;

    TNode(int val, TNode next) {
        this.val = val;
        this.next = next;
    }
}

class Solution {
    public int[] solve(int[] values) {
        TNode head = null;
        for (int i = values.length - 1; i >= 0; i--) head = new TNode(values[i], head);
        int n = 0;
        for (TNode cur = head; cur != null; cur = cur.next) n++;
        int[] out = new int[n];
        for (int k = 0; k < n; k++) {
            TNode cur = head;
            for (int s = 0; s < k; s++) cur = cur.next;
            out[k] = cur.val;
        }
        return out;
    }
}
