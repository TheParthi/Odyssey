import java.util.*;

class Solution {
    private ListNode rev(ListNode node) {
        if (node == null || node.next == null) return node;
        ListNode newHead = rev(node.next);
        node.next.next = node;
        node.next = null;
        return newHead;
    }

    public ListNode solve(ListNode head) {
        return rev(head);
    }
}
