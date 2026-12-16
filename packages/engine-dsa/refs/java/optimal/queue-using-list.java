import java.util.*;

class SNode {
    int val;
    SNode next;
    SNode(int val) { this.val = val; }
}

class Solution {
    private SNode head = null, tail = null;
    private int size = 0;

    public Solution() {
    }

    public void push(int x) {
        SNode node = new SNode(x);
        if (tail == null) head = node;
        else tail.next = node;
        tail = node;
        size++;
    }

    public int peek() {
        return head == null ? -1 : head.val;
    }

    public int pop() {
        if (head == null) return -1;
        int v = head.val;
        head = head.next;
        size--;
        if (head == null) tail = null;
        return v;
    }

    public int size() {
        return size;
    }

    public boolean isEmpty() {
        return head == null;
    }
}
