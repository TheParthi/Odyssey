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
    public boolean solve(int[] values, int key) {
        LNode head = null;
        for (int i = values.length - 1; i >= 0; i--) head = new LNode(values[i], head);
        List<Integer> arr = new ArrayList<>();
        for (LNode cur = head; cur != null; cur = cur.next) arr.add(cur.val);
        return arr.contains(key);
    }
}
