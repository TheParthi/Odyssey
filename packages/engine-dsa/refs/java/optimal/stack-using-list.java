import java.util.*;

class SNode {
    int val;
    SNode next;
    SNode(int val, SNode next) { this.val = val; this.next = next; }
}

class Solution {
    private SNode head = null;
    private int size = 0;

    public Solution() {
    }

    public void push(int x) {
        head = new SNode(x, head);
        size++;
    }

    public int top() {
        return head == null ? -1 : head.val;
    }

    public int pop() {
        if (head == null) return -1;
        int v = head.val;
        head = head.next;
        size--;
        return v;
    }

    public int size() {
        return size;
    }

    public boolean isEmpty() {
        return head == null;
    }
}
