import java.util.*;

class SNode {
    int val, index;
    SNode next;
    SNode(int val, int index) { this.val = val; this.index = index; }
}

class Solution {
    public int solve(int[] values, int pos) {
        int n = values.length;
        SNode[] nodes = new SNode[n];
        for (int i = 0; i < n; i++) nodes[i] = new SNode(values[i], i);
        for (int i = 0; i + 1 < n; i++) nodes[i].next = nodes[i + 1];
        if (pos >= 0) nodes[n - 1].next = nodes[pos];
        SNode head = n > 0 ? nodes[0] : null;
        SNode slow = head, fast = head;
        while (fast != null && fast.next != null) {
            slow = slow.next;
            fast = fast.next.next;
            if (slow == fast) {
                SNode entry = head;
                while (entry != slow) {
                    entry = entry.next;
                    slow = slow.next;
                }
                return entry.index;
            }
        }
        return -1;
    }
}
