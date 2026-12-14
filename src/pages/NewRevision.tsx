/* a claim revision request, as a page: the employee, the claims, the options, then send */
import {PageHeader} from '../components/ui';
import RevisionForm from '../forms/RevisionForm';
import {OVER} from '../data/requests';
import type {PageProps} from '../router';

export default function NewRevision({query}: Pick<PageProps, 'query'>) {
  // only a claim that a limit cut can start the form
  const claim = OVER.find(c => c.no === query?.get('claim'));
  return <>
    <PageHeader crumbs={[['Requests', '#/requests?sec=benefit'], ['Claim revisions', '#/requests?sec=benefit'], ['New claim revision']]} title="New claim revision" sub="Ask the insurer to look again at claims a limit did not cover." back="#/requests?sec=benefit" />
    <RevisionForm claimNo={claim?.no} />
  </>;
}
