from typing import Optional


def solve(head: Optional[ListNode]) -> Optional[ListNode]:
    stack = []
    cur = head
    while cur:
        stack.append(cur.val)
        cur = cur.next
    cur = head
    while cur:
        cur.val = stack.pop()
        cur = cur.next
    return head
