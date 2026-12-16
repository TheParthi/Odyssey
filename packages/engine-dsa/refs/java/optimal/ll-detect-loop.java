import java.util.*;

class SNode {
    int val;
    SNode next;
    SNode(int val, SNode next) { this.val = val; this.next = next; }
}

class Solution {
    public boolean solve(int[] values, int pos) {
        int n = values.length;
        SNode[] nodes = new SNode[n];
        for (int i = n - 1; i >= 0; i--) nodes[i] = new SNode(values[i], i + 1 < n ? nodes[i + 1] : null);
        if (pos >= 0) nodes[n - 1].next = nodes[pos];
        SNode head = n > 0 ? nodes[0] : null;
        SNode slow = head, fast = head;
        while (fast != null && fast.next != null) {
            slow = slow.next;
            fast = fast.next.next;
            if (slow == fast) return true;
        }
        return false;
    }
}
