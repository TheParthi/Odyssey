import java.util.*;

class LNode {
    int val;
    LNode next;

    LNode(int val, LNode next) {
        this.val = val;
        this.next = next;
    }
}

class Solution {
    public int solve(int[] values, int pos) {
        LNode head = null;
        for (int i = values.length - 1; i >= 0; i--) head = new LNode(values[i], head);
        if (pos >= 0) {
            LNode at = head;
            for (int i = 0; i < pos; i++) at = at.next;
            LNode tail = head;
            while (tail.next != null) tail = tail.next;
            tail.next = at;
        }
        Map<LNode, Integer> seen = new IdentityHashMap<>();
        int step = 0;
        for (LNode cur = head; cur != null; cur = cur.next) {
            if (seen.containsKey(cur)) return step - seen.get(cur);
            seen.put(cur, step++);
        }
        return 0;
    }
}
