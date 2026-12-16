import java.util.*;

class QNode {
    int val;
    QNode next;
    QNode(int v) { val = v; }
}

class Solution {
    private QNode head = null;

    public Solution() {
    }

    public void push(int x) {
        QNode node = new QNode(x);
        if (head == null) {
            head = node;
        } else {
            QNode cur = head;
            while (cur.next != null) cur = cur.next;
            cur.next = node;
        }
    }

    public int peek() {
        return head == null ? -1 : head.val;
    }

    public int pop() {
        if (head == null) return -1;
        int v = head.val;
        head = head.next;
        return v;
    }

    public int size() {
        int n = 0;
        for (QNode c = head; c != null; c = c.next) n++;
        return n;
    }

    public boolean isEmpty() {
        return head == null;
    }
}
