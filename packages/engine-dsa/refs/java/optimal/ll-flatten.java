import java.util.*;

class FNode {
    int val;
    FNode next, child;
    FNode(int val, FNode child) { this.val = val; this.child = child; }
}

class Solution {
    public int[] solve(int[][] lists) {
        FNode head = null;
        for (int r = lists.length - 1; r >= 0; r--) {
            FNode top = null;
            for (int i = lists[r].length - 1; i >= 0; i--) top = new FNode(lists[r][i], top);
            top.next = head;
            head = top;
        }
        FNode result = null;
        FNode col = head;
        while (col != null) {
            FNode nextCol = col.next;
            col.next = null;
            FNode dummy = new FNode(0, null), tail = dummy;
            FNode a = result, b = col;
            while (a != null && b != null) {
                if (a.val <= b.val) { tail.child = a; a = a.child; }
                else { tail.child = b; b = b.child; }
                tail = tail.child;
            }
            tail.child = a != null ? a : b;
            result = dummy.child;
            col = nextCol;
        }
        List<Integer> out = new ArrayList<>();
        for (FNode cur = result; cur != null; cur = cur.child) out.add(cur.val);
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
