import java.util.*;

class DNode {
    int val;
    DNode prev, next;

    DNode(int val, DNode next) {
        this.val = val;
        this.next = next;
    }
}

class Solution {
    public int[][] solve(int[] values, int target) {
        DNode head = null;
        for (int i = values.length - 1; i >= 0; i--) {
            DNode node = new DNode(values[i], head);
            if (head != null) head.prev = node;
            head = node;
        }
        List<int[]> pairs = new ArrayList<>();
        for (DNode a = head; a != null; a = a.next)
            for (DNode b = a.next; b != null; b = b.next)
                if (a.val + b.val == target) pairs.add(new int[] { a.val, b.val });
        return pairs.toArray(new int[0][]);
    }
}
