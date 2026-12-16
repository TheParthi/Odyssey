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
    public boolean solve(int[] values) {
        LNode head = null;
        for (int i = values.length - 1; i >= 0; i--) head = new LNode(values[i], head);
        List<Integer> arr = new ArrayList<>();
        for (LNode cur = head; cur != null; cur = cur.next) arr.add(cur.val);
        for (int i = 0, j = arr.size() - 1; i < j; i++, j--)
            if (!arr.get(i).equals(arr.get(j))) return false;
        return true;
    }
}
